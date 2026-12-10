import json

from chatbot import ChatbotService


response = ChatbotService().send_message(
    message="What does vasogenic edema indicate and what MRI sequences may help?",
    user_role="doctor",
    conversation_id="550e8400-e29b-41d4-a716-446655440000",
    context={
        "patient_id": "pt_1042",
        "report_id": "rep_8891",
        "authorized_clinical_summary": (
            "Authorized AI-assisted finding: suspected brain lesion "
            "with surrounding vasogenic edema."
        ),
        "conversation_history": [],
    },
)

print(json.dumps(response, indent=2, ensure_ascii=False))

