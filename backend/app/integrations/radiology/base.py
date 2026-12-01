from abc import ABC, abstractmethod


class RadiologyService(ABC):
    @abstractmethod
    def analyze(self, image_path: str, imaging_type: str) -> dict:
        raise NotImplementedError
