from fastapi import APIRouter

from app.api.v1 import flights, fares, booking, arrival, journey, notifications, analytics, auth

api_router = APIRouter()

# Each router already declares its own prefix, so none is added here.
# Final paths are therefore /api/v1/<resource>/... exactly once.
api_router.include_router(flights.router)
api_router.include_router(fares.router)
api_router.include_router(booking.router)
api_router.include_router(arrival.router)
api_router.include_router(journey.router)
api_router.include_router(notifications.router)
api_router.include_router(analytics.router)
api_router.include_router(auth.router)