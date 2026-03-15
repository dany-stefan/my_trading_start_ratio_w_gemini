import { NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';
import { SMA, MACD, RSI } from 'technicalindicators';

const yahooFinance = new YahooFinance();

export async function GET() {
  try {
    const symbols = ['VFV.TO', 'VIU.TO', 'VEE.TO'];
    
    // Fetch 1.5 years of data to ensure enough datapoints for 200 SMA
    const period1 = new Date();
    period1.setFullYear(period1.getFullYear() - 1);
    period1.setMonth(period1.getMonth() - 6);

    const etfData: Record<string, any> = {};

    for (const symbol of symbols) {
      // Format as YYYY-MM-DD
      const year = period1.getFullYear();
      const month = String(period1.getMonth() + 1).padStart(2, '0');
      const day = String(period1.getDate()).padStart(2, '0');
      const formattedDate = `${year}-${month}-${day}`;
      
      const queryOptions = { 
        period1: formattedDate,
        period2: new Date() // v3 requires period2 to be defined if period1 is defined
      };
      const historical = await yahooFinance.historical(symbol, queryOptions) as any[];
      
      const closes = historical.map((item: any) => item.close);
      const dates = historical.map((item: any) => item.date);

      // Calculate indicators
      const sma100 = SMA.calculate({ period: 100, values: closes });
      const sma200 = SMA.calculate({ period: 200, values: closes });
      const rsi = RSI.calculate({ period: 14, values: closes });
      const macd = MACD.calculate({
        values: closes,
        fastPeriod: 12,
        slowPeriod: 26,
        signalPeriod: 9,
        SimpleMAOscillator: false,
        SimpleMASignal: false
      });

      // Align indicators with the original dates by padding start with nulls
      etfData[symbol] = {
        historical,
        closes,
        dates,
        metrics: {
          currentPrice: closes[closes.length - 1],
          sma100: sma100[sma100.length - 1],
          sma200: sma200[sma200.length - 1],
          rsi: rsi[rsi.length - 1],
          macd: macd[macd.length - 1]
        }
      };
    }

    // Identify recommendation logic
    let recommendedEtf = null;
    let maxMomentumScore = -Infinity;

    for (const symbol of symbols) {
      const metrics = etfData[symbol].metrics;
      // Is undervalued? (Below 100 or 200 SMA)
      const isUndervalued = metrics.currentPrice < metrics.sma100 || metrics.currentPrice < metrics.sma200;
      
      // Momentum logic: (RSI below 50 but rising, MACD histogram positive)
      const macdHist = metrics.macd.histogram || 0;
      const momentumScore = (50 - metrics.rsi) + (macdHist * 10); // simplistic momentum weighting

      if (isUndervalued && momentumScore > maxMomentumScore) {
        maxMomentumScore = momentumScore;
        recommendedEtf = symbol;
      }
    }

    // Fallback if everything is overvalued or no strong signal
    if (!recommendedEtf) {
      // Just pick the one with the lowest RSI
      recommendedEtf = symbols.reduce((prev, curr) => 
        (etfData[prev].metrics.rsi < etfData[curr].metrics.rsi) ? prev : curr
      );
    }
    
    // Compute ratio sequences
    const ratios: Record<string, number[]> = {};
    const vfvCloses = etfData['VFV.TO'].closes;
    const viuCloses = etfData['VIU.TO'].closes;
    const veeCloses = etfData['VEE.TO'].closes;

    ratios['VFV/VIU'] = vfvCloses.map((c: number, i: number) => c / viuCloses[i]);
    ratios['VFV/VEE'] = vfvCloses.map((c: number, i: number) => c / veeCloses[i]);
    ratios['VIU/VEE'] = viuCloses.map((c: number, i: number) => c / veeCloses[i]);

    // Form final response payload
    const payload = {
      data: etfData,
      ratios: ratios,
      recommendation: {
        symbol: recommendedEtf,
        reasoning: "Selected based on relative distance to moving averages and momentum relative to peers."
      }
    };

    return NextResponse.json(payload, { status: 200 });

  } catch (error: any) {
    console.error("Error fetching ETF Data:", error);
    return NextResponse.json({ error: error.message || error.toString() }, { status: 500 });
  }
}
