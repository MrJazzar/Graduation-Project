def build_doctor_user_prompt(
    message: str,
    patient_context: str,
    kb_text: str,
) -> str:
    return (
        "### RETRIEVED MEDICAL LITERATURE:\n"
        f"{kb_text}\n\n"
        "### AUTHORIZED PATIENT-SPECIFIC CONTEXT:\n"
        f"{patient_context}\n\n"
        "### DOCTOR QUERY:\n"
        f"{message}"
    )
