TRUNKS = ["text", "image", "video", "other"]

RELATION_TYPES = [
    "tech_support",
    "demand_driven",
    "co_evolution",
    "competition",
    "derivation",
]

MILESTONE_LEVELS = ["S", "A", "B", "C", "D"]

CRAWL_TYPES = ["weekly", "daily", "manual"]

CRAWL_STATUSES = ["running", "success", "failed", "partial"]

NODE_SHAPES = ["sphere", "cube", "octahedron", "torus", "cone", "ring", "pyramid"]

TRUNK_COLORS_HEX = {
    "text": "#3B82F6",
    "image": "#8B5CF6",
    "video": "#F97316",
    "other": "#10B981",
}

TRUNK_COLORS_HSL = {
    "text": (210, 0.85, 0.60),
    "image": (275, 0.70, 0.55),
    "video": (28, 0.90, 0.55),
    "other": (150, 0.70, 0.45),
}

RELATION_COLORS = {
    "tech_support": "#60A5FA",
    "demand_driven": "#F59E0B",
    "co_evolution": "#34D399",
    "competition": "#EF4444",
    "derivation": "#A78BFA",
}

RELATION_LINE_STYLES = {
    "tech_support": "solid",
    "demand_driven": "dashed",
    "co_evolution": "solid",
    "competition": "dotted",
    "derivation": "dashed",
}

MILESTONE_GLOW = {
    "S": 1.0,
    "A": 0.7,
    "B": 0.4,
    "C": 0.0,
    "D": 0.0,
}

MILESTONE_SIZE = {
    "S": 2.5,
    "A": 1.8,
    "B": 1.2,
    "C": 0.8,
    "D": 0.5,
}