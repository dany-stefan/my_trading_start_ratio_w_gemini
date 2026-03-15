#!/bin/bash
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use 20
cd /Users/danystefan/Documents/workspace/my_trading_start_ratio_w_gemini
node scripts/backtester.mjs >> scripts/backtester.log 2>&1
