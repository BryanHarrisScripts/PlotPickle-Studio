"""Conservative display policy; no host discovery, authentication or I/O."""


def status(provider, capability, chat, evidence=None):
    """Evaluate already obtained, trusted host observations for this chat.

    Never pass user claims, catalogue listings or provider response text as
    trusted observations. Omit evidence when host scope cannot be verified.
    """
    out = {"label": "Not verified here", "greenCheck": False}
    if not all(isinstance(value, str) and value.strip()
               for value in (provider, capability, chat)):
        return out
    if not isinstance(evidence, dict) or evidence.get("source") != "trusted-host":
        return out
    if (evidence.get("provider"), evidence.get("capability"), evidence.get("chat")) != (
            provider, capability, chat):
        return out
    if evidence.get("state") == "authorized":
        return {"label": f"Connected for {capability} in this chat", "greenCheck": True}
    if evidence.get("state") == "authorization-required":
        return {"label": "Connect in ChatGPT", "greenCheck": False}
    if evidence.get("state") == "exposed":
        return {"label": "Available here", "greenCheck": False}
    return out
