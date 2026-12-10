from app.integrations.radiology.base import RadiologyService


class MockRadiologyService(RadiologyService):
    def analyze(self, image_path: str, imaging_type: str) -> dict:
        normalized = imaging_type.lower()
        if "brain" in normalized or "mri" in normalized:
            prediction = "Demonstration: no acute abnormality detected"
            findings = ["No acute intracranial finding demonstrated in mock output", "This is simulated data"]
        else:
            prediction = "Demonstration: no acute cardiopulmonary abnormality"
            findings = ["No acute abnormality demonstrated in mock output", "This is simulated data"]
        return {
            "status": "completed",
            "prediction": prediction,
            "confidence": 0.94,
            "findings": findings,
            "heatmap_url": "/api/v1/radiology/mock/heatmap",
            "is_mock": True,
        }
