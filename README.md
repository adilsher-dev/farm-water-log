# Farm Water Log

Farm Water Log is a small web app for keeping track of water used on a farm. You can create a farm, add meter readings one by one, or upload a CSV file. The dashboard compares water use before and after an irrigation automation system was installed.

This project was built as part of a full-stack internship assignment.

## Tech used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Axios
- **Backend:** Python, FastAPI, SQLAlchemy
- **Database:** SQLite
- **Tests:** pytest

## Run the project locally

You will need Python 3.11 or newer and Node.js 20 or newer.

### 1. Start the backend

Open a terminal in the project folder and run:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`. You can view and try the endpoints at `http://localhost:8000/docs`.

If PowerShell blocks virtual-environment activation, run this once in that terminal and try the activation command again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### 2. Start the frontend

Open a second terminal in the project folder:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`). The frontend uses `http://localhost:8000` for the API by default. If your backend runs at a different address, update `VITE_API_URL` in `frontend/.env`.

### macOS or Linux

The same steps apply, but activate the Python environment with:

```bash
source .venv/bin/activate
```

Use `cp .env.example .env` in the frontend folder instead of the PowerShell `Copy-Item` command.

## Try it with the sample data

The repository includes `green_acres_readings.csv` as sample data.

1. Open the app and create a farm with these details:
   - Farm name: **Green Acres**
   - Owner: **R. Sharma**
   - Area: **4.5 hectares**
   - Crop: **sugarcane**
   - Irrigation type: **drip**
   - Automation date: **1 September 2026**
2. Open that farm, choose **Add readings**, and upload `green_acres_readings.csv`.
3. Return to the farm dashboard to see the usage chart and summary.

The sample file contains a mix of valid and invalid readings, so the upload result should report **122 saved**, **2 flagged**, and **4 rejected** rows. Flagged readings are saved but excluded from the summary calculations.

There is also a command-line import option. Run it from the `backend` folder:

```powershell
python -m scripts.import_sample ..\green_acres_readings.csv
```

Use either the app upload or the command-line import for a fresh database. If you use both with the same sample file, the second upload will encounter duplicate dates.

## What the app does

- Create farms and view the farm list.
- Filter farms by crop.
- Add daily meter readings manually or through a CSV upload.
- Reject negative volumes, future dates, and duplicate dates.
- Flag unusually high readings for review.
- Filter a farm's readings by date.
- Compare average daily use before and after the automation date.
- Calculate estimated water saved and credits.

## API routes

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/farms` | Create a farm |
| `GET` | `/farms` | List farms; supports the `crop` filter |
| `GET` | `/farms/{farm_id}` | Get one farm |
| `PATCH` | `/farms/{farm_id}` | Update farm details |
| `POST` | `/farms/{farm_id}/readings` | Add a single reading |
| `GET` | `/farms/{farm_id}/readings` | List readings; supports `from` and `to` date filters |
| `POST` | `/farms/{farm_id}/readings/upload` | Upload readings from a CSV file |
| `GET` | `/farms/{farm_id}/summary` | Get the water-use summary |

Interactive API documentation is available at `http://localhost:8000/docs` while the backend is running.

## CSV format

The upload expects a CSV file with these column names:

```csv
reading_date,volume_m3
2026-07-01,120.0
2026-07-02,118.5
```

Dates should use `YYYY-MM-DD`. The upload limit is 5 MB. Invalid rows are reported with their line number and a reason.

## How the summary is calculated

- Readings before the automation date are used for the baseline.
- Readings on or after the automation date are used for the post-automation period.
- Flagged readings are left out of both averages and the savings calculation.
- Water saved is calculated from the baseline daily average and the post-automation readings. The result cannot be less than zero.
- One credit is awarded for every complete 1,000 m³ saved.

If either period has no usable readings, the API reports `insufficient_data` instead of calculating a reduction.

## Run the tests

From the `backend` folder, with the virtual environment active:

```powershell
python -m pytest -q
```

To create a production build of the frontend, open a terminal in `frontend` and run:

```powershell
npm ci
npm run build
```

## Project layout

```text
backend/
  app/
    models/       Database models
    routes/       API endpoints
    schemas/      Request and response validation
    services/     Reading validation, CSV handling and summary calculations
  scripts/        Sample-data import script
  tests/          Backend tests
frontend/
  src/
    components/   Shared UI components
    pages/        Farms, farm details and reading entry screens
    services/     API calls
    types/        TypeScript types
  .env.example
  package.json
green_acres_readings.csv
```

## Current limitations

This is an assignment project rather than a deployed production service. It does not currently include user login, role-based access, or cloud deployment. The backend uses SQLite by default, which keeps local setup simple.
