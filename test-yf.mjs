import YahooFinance from 'yahoo-finance2';
const yahooFinance = new YahooFinance();
import { SMA, MACD, RSI } from 'technicalindicators';

async function test() {
  try {
    const symbol = 'VFV.TO';
    const period1 = new Date();
    period1.setFullYear(period1.getFullYear() - 1);
    period1.setMonth(period1.getMonth() - 6);
    
    // Test the historical call
    console.log("Fetching historical...");
    const historical = await yahooFinance.historical(symbol, { period1: period1.toISOString() });
    console.log("Success! Points:", historical.length);
  } catch (error) {
    console.error("Error details:", error);
  }
}
test();
