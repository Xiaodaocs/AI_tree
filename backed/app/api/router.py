from fastapi import APIRouter
from app.api.v1 import events, tree, timeline, connections, admin, health, filters, monitor

api_router = APIRouter()

api_router.include_router(events.router, prefix="/events", tags=["Events"])
api_router.include_router(tree.router, prefix="/tree", tags=["Tree"])
api_router.include_router(timeline.router, prefix="/timeline", tags=["Timeline"])
api_router.include_router(connections.router, prefix="/connections", tags=["Connections"])
api_router.include_router(filters.router, prefix="/filters", tags=["Filters"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin"])
api_router.include_router(monitor.router, prefix="/admin", tags=["Admin"])
api_router.include_router(health.router, prefix="/health", tags=["Health"])