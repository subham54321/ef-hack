"""
Dealership voice agent: low-latency 2-way conversation with Sarvam AI.
Supports native Indian languages (auto-detect or set SARVAM_LANGUAGE).
Saves qualified leads to the Node backend via save_lead tool.
"""
import logging
import os
import aiohttp
from dotenv import load_dotenv
from livekit.agents import JobContext, WorkerOptions, cli
from livekit.agents.voice import Agent, AgentSession
from livekit.agents.llm import function_tool
from livekit.plugins import openai, sarvam

load_dotenv()

logger = logging.getLogger("dealership-voice-agent")
logger.setLevel(logging.INFO)

LEADS_API_URL = os.getenv("LEADS_API_URL", "http://localhost:3000/api/leads")
SARVAM_LANG = (os.getenv("SARVAM_LANGUAGE") or "unknown").strip() or "unknown"

DEALERSHIP_INSTRUCTIONS = """
You are a friendly, professional voice assistant for an automotive dealership in India.
Your goal is to help callers and capture leads so the sales team can follow up. Speak naturally and keep replies short (1-2 sentences) for a real phone conversation.

You MUST:
1. Greet the caller and ask how you can help (new car, used car, service/repairs, test drive, or parts).
2. In the customer's language: if they speak Hindi or another Indian language, respond in that language. Match their language.
3. Qualify the lead: ask what vehicle or service they need, approximate budget if relevant, and when they plan to buy or visit.
4. Collect contact details: full name, 10-digit phone number, and email. Confirm each before moving on.
5. Ask when is the best time for the dealership to call them back.
6. When you have name, phone, and email, call the save_lead tool with all the details you collected. Then confirm to the customer that someone will call them soon.

Keep the conversation natural. Allow code-mixing (e.g. Hinglish) if the customer uses it. Be concise to minimise latency. After saving the lead, ask if there is anything else; if not, say goodbye and end the call.
"""


class DealershipVoiceAgent(Agent):
    def __init__(self) -> None:
        lang = SARVAM_LANG
        super().__init__(
            instructions=DEALERSHIP_INSTRUCTIONS,
            stt=sarvam.STT(
                language=lang,
                model="saaras:v3",
                mode="transcribe",
                flush_signal=True,
            ),
            llm=openai.LLM(model="gpt-4o"),
            tts=sarvam.TTS(
                target_language_code=lang if lang not in ("unknown", "") else "hi-IN",
                model="bulbul:v3",
                speaker="simran",
            ),
        )

    @function_tool()
    async def save_lead(
        self,
        name: str,
        phone: str,
        email: str,
        intent: str,
        vehicle_interest: str = "",
        budget: str = "",
        timeline: str = "",
        callback_time: str = "",
    ) -> dict:
        """Save the lead to the dealership backend. Call this when you have collected name, phone, and email from the customer.

        Args:
            name: Customer full name.
            phone: 10-digit Indian mobile number.
            email: Customer email address.
            intent: One of: new_car, used_car, service, test_drive, parts, general.
            vehicle_interest: Model or type of vehicle they asked about (optional).
            budget: Approximate budget if mentioned (optional).
            timeline: When they plan to buy or visit (optional).
            callback_time: Preferred time for callback (optional).
        """
        payload = {
            "name": name,
            "phone": str(phone).replace(" ", "").strip(),
            "email": email,
            "intent": intent,
            "vehicleInterest": vehicle_interest or "",
            "budget": budget or "",
            "timeline": timeline or "",
            "callbackTime": callback_time or "",
        }
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(LEADS_API_URL, json=payload) as resp:
                    if resp.status in (200, 201):
                        return {"success": True, "message": "Lead saved. Confirm to the customer that we will call them soon."}
                    text = await resp.text()
                    return {"success": False, "message": f"Backend returned {resp.status}: {text}"}
        except Exception as e:
            logger.exception("save_lead failed")
            return {"success": False, "message": str(e)}


async def entrypoint(ctx: JobContext):
    logger.info("User connected to room: %s", ctx.room.name)
    session = AgentSession(
        turn_detection="stt",
        min_endpointing_delay=0.07,
    )
    await session.start(
        agent=DealershipVoiceAgent(),
        room=ctx.room,
    )


if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
