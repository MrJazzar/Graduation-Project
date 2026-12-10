from app.integrations.radiology.base import RadiologyService


class RealRadiologyService(RadiologyService):
    """Placeholder for the independently developed radiology model."""
    def analyze(self, image_path: str, imaging_type: str) -> dict:
        raise RuntimeError("Real radiology integration is not configured")
