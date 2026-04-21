"""Hand-curated age-bracket weekly diet plan templates for KidBite.

Each template: 7 days x 5 meal slots. Food IDs reference seed_foods.py.
"""

MEAL_SLOTS = ["early_morning", "breakfast", "lunch", "evening_snack", "dinner"]

SLOT_LABELS = {
    "early_morning": "Early Morning",
    "breakfast": "Breakfast",
    "lunch": "Lunch",
    "evening_snack": "Evening Snack",
    "dinner": "Dinner",
}

SLOT_TIMES = {
    "early_morning": "07:00",
    "breakfast": "09:00",
    "lunch": "12:30",
    "evening_snack": "16:00",
    "dinner": "19:00",
}

SLOT_EMOJIS = {
    "early_morning": "🌅",
    "breakfast": "🥣",
    "lunch": "🍽️",
    "evening_snack": "🍎",
    "dinner": "🌙",
}

# 6-8 months: mostly purees, introduce iron + allergens gradually
PLAN_6_8M = {
    "Monday":    {"early_morning": ["food-banana"],        "breakfast": ["food-oatmeal", "food-apple"],          "lunch": ["food-sweet-potato", "food-lentils"],  "evening_snack": ["food-avocado"],   "dinner": ["food-rice", "food-spinach"]},
    "Tuesday":   {"early_morning": ["food-pear"],          "breakfast": ["food-rice", "food-peach"],             "lunch": ["food-carrot", "food-chicken"],        "evening_snack": ["food-yogurt"],    "dinner": ["food-pumpkin", "food-quinoa"]},
    "Wednesday": {"early_morning": ["food-mango"],         "breakfast": ["food-oatmeal", "food-peanut"],         "lunch": ["food-broccoli", "food-tofu"],         "evening_snack": ["food-banana"],    "dinner": ["food-sweet-potato", "food-beans"]},
    "Thursday":  {"early_morning": ["food-avocado"],       "breakfast": ["food-rice", "food-egg"],               "lunch": ["food-zucchini", "food-chicken"],      "evening_snack": ["food-pear"],      "dinner": ["food-lentils", "food-pumpkin"]},
    "Friday":    {"early_morning": ["food-banana"],        "breakfast": ["food-oatmeal", "food-strawberry"],     "lunch": ["food-cauliflower", "food-fish-salmon"], "evening_snack": ["food-yogurt"],  "dinner": ["food-rice", "food-peas"]},
    "Saturday":  {"early_morning": ["food-mango"],         "breakfast": ["food-quinoa", "food-blueberry"],       "lunch": ["food-carrot", "food-beef"],           "evening_snack": ["food-avocado"],   "dinner": ["food-pumpkin", "food-tofu"]},
    "Sunday":    {"early_morning": ["food-pear"],          "breakfast": ["food-oatmeal", "food-apple"],          "lunch": ["food-broccoli", "food-lentils"],      "evening_snack": ["food-banana"],    "dinner": ["food-sweet-potato", "food-chicken"]},
}

# 9-11 months: soft finger foods, variety, allergen exposure
PLAN_9_11M = {
    "Monday":    {"early_morning": ["food-banana"],        "breakfast": ["food-oatmeal", "food-peanut"],         "lunch": ["food-sweet-potato", "food-chicken", "food-broccoli"], "evening_snack": ["food-cheese", "food-pear"],    "dinner": ["food-pasta", "food-tofu", "food-spinach"]},
    "Tuesday":   {"early_morning": ["food-yogurt"],        "breakfast": ["food-egg", "food-bread"],              "lunch": ["food-rice", "food-beef", "food-carrot"],               "evening_snack": ["food-blueberry", "food-cheese"], "dinner": ["food-quinoa", "food-beans", "food-zucchini"]},
    "Wednesday": {"early_morning": ["food-mango"],         "breakfast": ["food-oatmeal", "food-cashew"],         "lunch": ["food-pumpkin", "food-lentils", "food-peas"],           "evening_snack": ["food-banana", "food-almond"],   "dinner": ["food-rice", "food-fish-salmon", "food-cauliflower"]},
    "Thursday":  {"early_morning": ["food-avocado"],       "breakfast": ["food-egg", "food-strawberry"],         "lunch": ["food-sweet-potato", "food-tofu", "food-spinach"],      "evening_snack": ["food-yogurt", "food-apple"],    "dinner": ["food-pasta", "food-chicken", "food-broccoli"]},
    "Friday":    {"early_morning": ["food-pear"],          "breakfast": ["food-oatmeal", "food-sesame"],         "lunch": ["food-quinoa", "food-shrimp", "food-carrot"],           "evening_snack": ["food-cheese", "food-peach"],    "dinner": ["food-rice", "food-lentils", "food-zucchini"]},
    "Saturday":  {"early_morning": ["food-banana"],        "breakfast": ["food-bread", "food-egg"],              "lunch": ["food-pumpkin", "food-beef", "food-peas"],              "evening_snack": ["food-blueberry"],               "dinner": ["food-pasta", "food-beans", "food-spinach"]},
    "Sunday":    {"early_morning": ["food-mango"],         "breakfast": ["food-oatmeal", "food-peanut"],         "lunch": ["food-rice", "food-chicken", "food-broccoli"],          "evening_snack": ["food-yogurt", "food-strawberry"], "dinner": ["food-sweet-potato", "food-tofu", "food-cauliflower"]},
}

# 12m+: family foods, 3 meals + 2 snacks
PLAN_12M = {
    "Monday":    {"early_morning": ["food-banana", "food-yogurt"],  "breakfast": ["food-oatmeal", "food-peanut", "food-blueberry"],   "lunch": ["food-pasta", "food-chicken", "food-broccoli"],             "evening_snack": ["food-cheese", "food-apple"],   "dinner": ["food-rice", "food-beans", "food-spinach"]},
    "Tuesday":   {"early_morning": ["food-mango"],                  "breakfast": ["food-egg", "food-bread", "food-avocado"],          "lunch": ["food-quinoa", "food-beef", "food-carrot"],                 "evening_snack": ["food-yogurt", "food-peach"],   "dinner": ["food-sweet-potato", "food-fish-salmon", "food-peas"]},
    "Wednesday": {"early_morning": ["food-pear"],                   "breakfast": ["food-oatmeal", "food-almond", "food-banana"],      "lunch": ["food-pasta", "food-tofu", "food-spinach"],                 "evening_snack": ["food-cheese", "food-strawberry"], "dinner": ["food-rice", "food-lentils", "food-zucchini"]},
    "Thursday":  {"early_morning": ["food-yogurt", "food-blueberry"], "breakfast": ["food-bread", "food-egg", "food-sesame"],         "lunch": ["food-rice", "food-shrimp", "food-broccoli"],               "evening_snack": ["food-avocado"],                 "dinner": ["food-quinoa", "food-chicken", "food-carrot"]},
    "Friday":    {"early_morning": ["food-mango"],                  "breakfast": ["food-oatmeal", "food-cashew"],                     "lunch": ["food-sweet-potato", "food-tofu", "food-cauliflower"],     "evening_snack": ["food-cheese", "food-apple"],   "dinner": ["food-pasta", "food-beef", "food-peas"]},
    "Saturday":  {"early_morning": ["food-banana"],                 "breakfast": ["food-egg", "food-bread", "food-strawberry"],       "lunch": ["food-rice", "food-beans", "food-spinach"],                 "evening_snack": ["food-yogurt", "food-peach"],   "dinner": ["food-pumpkin", "food-chicken", "food-broccoli"]},
    "Sunday":    {"early_morning": ["food-pear", "food-almond"],    "breakfast": ["food-oatmeal", "food-blueberry"],                  "lunch": ["food-pasta", "food-fish-salmon", "food-zucchini"],         "evening_snack": ["food-cheese"],                  "dinner": ["food-rice", "food-lentils", "food-carrot"]},
}


def get_plan_for_age(age_months: int):
    if age_months < 9:
        return {"bracket": "6-8 months", "plan": PLAN_6_8M}
    if age_months < 12:
        return {"bracket": "9-11 months", "plan": PLAN_9_11M}
    return {"bracket": "12+ months", "plan": PLAN_12M}
