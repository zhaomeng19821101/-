@echo off
start "" http://127.0.0.1:5000
cd /d "%~dp0"
python app.py
