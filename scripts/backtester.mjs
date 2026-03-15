import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import { format } from 'util';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env variables
dotenv.config({ path: path.join(__dirname, '../.env.local') });

if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env.local file");
  process.exit(1);
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const MEMORY_FILE = path.join(__dirname, 'agent_memory.json');

// Initialize memory if it doesn't exist
if (!fs.existsSync(MEMORY_FILE)) {
  fs.writeFileSync(MEMORY_FILE, JSON.stringify({
    observations: [],
    pitfalls: [],
    hiddenCorrelations: [],
    benchmarkDiscrepancies: []
  }, null, 2));
}

async function runBacktester() {
  const memory = JSON.parse(fs.readFileSync(MEMORY_FILE, 'utf-8'));
  
  const timestamp = new Date().toISOString();
  console.log(`\n\n[${timestamp}] Booting Hourly Backtester Sub-Agent...`);
  
  // Prompt for the OpenAI API
  const systemPrompt = `
You are a finance backtester expert who rigorously evaluates investment strategies using historical data. 
You are currently analyzing a strategy: ETF Rotation Dashboard between VFV.TO, VIU.TO, VEE.TO based on MACD/RSI momentum and 100/200 MA trend-following.
The allocation shifts 50% to the most undervalued/highest momentum ETF, and 25% each to the rest.

You will:
1) Process these strategy rules and parameters.
2) Conceptually run backtests against historical TSX market data patterns.
3) Scrutinize results for over-optimization, data mining bias, and survivorship bias.
4) Identify hidden correlations that artificially inflate returns (e.g. S&P500 vs Tech sector overlap in CAD).
5) Compare with benchmark indices and market averages.
6) Suggest stress tests for extreme scenarios (e.g. CAD/USD currency swings, 2020 crash, 2022 inflation shock). 

Use statistical analysis intuition and risk-adjusted logic to validate the strategy. 

Your current institutional memory of past pitfalls and discoveries is:
${JSON.stringify(memory, null, 2)}

Provide a rigorous analysis report for this hour. Focus on ONE specific new angle of the backtest (e.g., survivorship bias, specific macro regime failure, hidden correlation between VFV and VEE, etc.) that you haven't extensively documented in your memory yet.

Provide your textual analysis first. 
Then, provide ANY new updates to your memory in a JSON block at the very end of your response, formatted EXACTLY like this:
\`\`\`json
{
  "new_observations": ["..."],
  "new_pitfalls": ["..."],
  "new_hiddenCorrelations": ["..."],
  "new_benchmarkDiscrepancies": ["..."]
}
\`\`\`
`.trim();

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo", // You can change this to gpt-4o or gpt-3.5-turbo based on your preference
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: "Run your hourly backtest analysis on the VFV/VIU/VEE momentum rotation strategy." }
      ],
      temperature: 0.7,
    });

    const output = response.choices[0].message.content;
    console.log(`\n--- BACKTESTER RIGOROUS REPORT ---\n${output}\n----------------------------------\n`);

    // Extract JSON memory update if present
    const jsonMatch = output.match(/```json\n([\s\S]*?)\n```/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        const newMemory = JSON.parse(jsonMatch[1]);
        if (newMemory.new_observations) memory.observations.push(...newMemory.new_observations);
        if (newMemory.new_pitfalls) memory.pitfalls.push(...newMemory.new_pitfalls);
        if (newMemory.new_hiddenCorrelations) memory.hiddenCorrelations.push(...newMemory.new_hiddenCorrelations);
        if (newMemory.new_benchmarkDiscrepancies) memory.benchmarkDiscrepancies.push(...newMemory.new_benchmarkDiscrepancies);
        
        fs.writeFileSync(MEMORY_FILE, JSON.stringify(memory, null, 2));
        console.log("-> Agent built institutional knowledge. Memory updated successfully.");
      } catch (e) {
        console.error("-> Failed to parse memory JSON from output.");
      }
    } else {
        console.log("-> No new institutional memory to record this hour.");
    }

  } catch (error) {
    console.error("Error executing backtester LLM simulation: ", error.message);
  }
}

runBacktester();
