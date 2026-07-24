from app.database import collection_settings

SETTINGS_KEY = "enterprise_settings"


def get_settings():
    settings = collection_settings.find_one({"settings_key": SETTINGS_KEY})
    if not settings:
        return {}

    settings["_id"] = str(settings["_id"])
    return settings


def update_settings(settings):
    payload = dict(settings or {})
    payload.pop("_id", None)
    payload["settings_key"] = SETTINGS_KEY

    collection_settings.update_one(
        {"settings_key": SETTINGS_KEY},
        {"$set": payload},
        upsert=True,
    )

    return {"message": "Settings saved successfully"}
