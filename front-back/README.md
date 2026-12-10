# MedNexa

The V2 workspace contains the complete frontend and backend implementation.

AI-assisted medical management platform. MedNexa is an academic demonstration application; all AI output is simulated and must not be used for diagnosis.

## Quick start

```powershell
Set-Location .\V2
py -3.11 -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r backend\\requirements.txt
cd backend
python -m app.seed
uvicorn app.main:app --reload
```

## Role-based screens

Patients can book at `/patient/appointments` by specialty, doctor, date, and an available time. Doctor Assistants manage their assigned doctor's working hours and appointments at `/doctor-assistant/schedule`; doctors use `/doctor/chat` for the clinical assistant. Administrators can filter by role, specialty, and account state, then manage roles and access from `/admin/users`. Doctor dismissal disables sign-in while preserving the account and clinical records; dismissed doctors can be reinstated by an administrator.

The doctor chat keeps General Questions separate from Patient Chats. Patient chat histories are titled with the assigned patient's name; messages and uploaded images are saved with the conversation. Image files are stored under the configured `storage_dir/chat-images` directory and can only be retrieved by the doctor who owns the conversation.

Start the frontend from `V2\frontend` with `npm install` and `npm run dev`, then sign in to open the corresponding workspace:

- Doctor: http://localhost:3000/doctor — `doctor@mednexa.demo` / `Doctor@123`
- Doctor Assistant: http://localhost:3000/doctor-assistant — `assistant@mednexa.demo` / `Assistant@123`
- Patient: http://localhost:3000/patient — `patient1@mednexa.demo` / `Patient@123`
- Admin: http://localhost:3000/admin — `admin@mednexa.demo` / `Admin@123`

API documentation: http://localhost:8000/docs