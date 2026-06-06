#!/usr/bin/env python3
"""Seed demo inventory: 2022 Hyundai Creta."""

from backend.app.db.models import Vehicle, VehicleStatus
from backend.app.db.session import SessionLocal


def main() -> None:
    db = SessionLocal()
    try:
        existing = db.query(Vehicle).filter(Vehicle.make == "Hyundai", Vehicle.model == "Creta").first()
        if existing:
            print(f"Demo vehicle already exists: {existing.id}")
            return

        vehicle = Vehicle(
            make="Hyundai",
            model="Creta",
            year=2022,
            price=1199000,
            status=VehicleStatus.available,
            images=[],
        )
        db.add(vehicle)
        db.commit()
        db.refresh(vehicle)
        print(f"Seeded demo vehicle: {vehicle.id} — {vehicle.year} {vehicle.make} {vehicle.model}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
