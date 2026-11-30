"""Constants for the HGSmart Pet Feeder integration."""
DOMAIN = "hgsmart"

# API Configuration
BASE_URL = "https://hgsmart.net/hsapi"
CLIENT_ID = "r3ptinrmmsl9rnlis6yf"
CLIENT_SECRET = "ss9Ytzb4gSceaPhwhKteAPLiVP4pmU8zxLEcWuscM6Vsnj7wMt"

# Configuration
CONF_UPDATE_INTERVAL = "update_interval"
CONF_REFRESH_TOKEN = "refresh_token"
CONF_COMPENSATE_TIMEZONE_OFFSET = "compensate_timezone_offset"

# Default settings
DEFAULT_UPDATE_INTERVAL = 15

# Schedule configuration
SCHEDULE_SLOTS = 6  # Slots numbered 0-5
MAX_SCHEDULE_SLOTS = 10  # Slot ID is one digit in the plan string; SF35 uses all
WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]  # SF35 mask order
MIN_PORTIONS = 1
MAX_PORTIONS = 9
SF_MAX_MANUAL_PORTIONS = 6  # SF35 manual feed cap
SF_MAX_SCHEDULE_PORTIONS = 24  # SF35 scheduled meals

# Meal call sound (device attribute identifiers: music, choosevoice)
MEAL_CALL_OPTION_DEFAULT = "Default"
MEAL_CALL_OPTION_CUSTOM = "Custom Recording"
ATTR_CHOOSEVOICE = "choosevoice"
ATTR_CHILD = "child"  # button lockout (0=off, 1=on)
SF_MAX_VOICE_PLAY_COUNT = 3  # SF35 choosevoice play count (0=mute, 1-3)
SF_MEAL_CALL_OPTIONS = ("Mute", "1x", "2x", "3x")

# SF35 lid control (capmode MSDD, capstatus 0/1) & hopper alert
ATTR_BUCKETSTATUS = "bucketstatus"
ATTR_CAPMODE = "capmode"
ATTR_CAPSTATUS = "capstatus"
SF_MIN_LID_CLOSE_DELAY = 1
SF_MAX_LID_CLOSE_DELAY = 15
LID_MODE_ALWAYS_OPEN = "Always Open"
LID_MODE_RECOGNITION = "Recognition Mode"
LID_SPEED_FAST = "Fast"
LID_SPEED_NORMAL = "Normal"
LID_SPEED_SLOW = "Slow"

# Local feeding weight tracking
DEFAULT_GRAMS_PER_PORTION = 10.0

# Models tested with this integration; others load as generic feeders
SUPPORTED_MODEL_PREFIXES = ("S25", "S30", "SF35")

# Models whose custom meal-call sound upload was validated on hardware
CUSTOM_SOUND_MODELS = ("S30D",)
