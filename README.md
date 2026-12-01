# MedNexa

AI-assisted medical management platform. MedNexa is an academic demonstration application; all AI output is simulated and must not be used for diagnosis.

## Quick start

```powershell
cd Graduation-Project
py -3.11 -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r backend\\requirements.txt
cd backend
python -m app.seed
uvicorn app.main:app --reload
```

Demo credentials:

- Admin: `admin@mednexa.demo` / `Admin@123`
- Doctor: `doctor@mednexa.demo` / `Doctor@123`
- Patient: `patient1@mednexa.demo` / `Patient@123`

API documentation: `http://localhost:8000/docs`