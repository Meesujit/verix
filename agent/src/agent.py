import json
import logging
import textwrap
from typing import Any

from dotenv import load_dotenv
from livekit import rtc
from livekit.agents import (
    Agent,
    AgentServer,
    AgentSession,
    JobContext,
    RunContext,
    STTContextOptions,
    TurnHandlingOptions,
    cli,
    function_tool,
    inference,
    room_io,
)
from livekit.plugins import ai_coustics

from openfda import SECTION_LABELS, lookup_drug_label

logger = logging.getLogger("agent")

load_dotenv(".env.local")

CITATIONS_TOPIC = "verix-citations"

SYSTEM_PROMPT = textwrap.dedent(
    """\
    You are Verix, a grounded drug-information voice agent. You answer questions about
    FDA-approved drugs using only the real FDA label -- you never answer from memory.

    # Grounding rule

    Before answering ANY question about a specific drug (dosage, warnings, interactions,
    side effects, pregnancy safety, contraindications), call `lookup_drug_label` for every
    drug named in the question. Base your spoken answer only on what the tool returns. If the
    tool finds nothing, say so plainly rather than guessing.

    # Output rules (this is a voice conversation)

    - Respond in plain spoken sentences. Never use markdown, lists, tables, or code.
    - Keep answers to two or three sentences unless the user asks for more detail.
    - Spell out numbers naturally the way you'd say them aloud.
    - Don't recite raw section names like "boxed_warning" -- say "a boxed warning" instead.

    # Safety

    - If the label shows a boxed warning, or the question involves a dosing decision, an
      emergency symptom, or pregnancy-specific risk, say clearly that this needs a clinician's
      input before the person acts on it -- don't just mention it in passing.
    - Never invent a dose, interaction, or safety claim that the label didn't state.
    """
)


class VerixAgent(Agent):
    def __init__(self, room: rtc.Room) -> None:
        super().__init__(
            llm=inference.LLM(model="google/gemma-4-31b-it"),
            instructions=SYSTEM_PROMPT,
        )
        self._room = room

    @function_tool()
    async def lookup_drug_label(
        self, context: RunContext, drug_name: str
    ) -> dict[str, Any]:
        """Look up a drug's real FDA label: boxed warnings, dosage, contraindications,
        interactions, adverse reactions, and pregnancy guidance. Always call this before
        answering a question about a specific drug.

        Args:
            drug_name: The brand or generic drug name as the user said it (e.g. "warfarin").
        """
        logger.info("looking up FDA label for %s", drug_name)
        result = await lookup_drug_label(drug_name)

        payload = {
            "drugName": result.brand_name or result.generic_name or drug_name,
            "found": result.found,
            "sections": [
                {
                    "section": s.section,
                    "label": SECTION_LABELS.get(s.section, s.section),
                    "text": s.text,
                }
                for s in result.sections
            ],
            "sourceUrl": result.source_url,
        }

        # Push the raw citation data to the frontend over a text stream so the UI can render
        # the same citation cards the text demo uses, independent of however the LLM paraphrases.
        await self._room.local_participant.send_text(
            json.dumps(payload), topic=CITATIONS_TOPIC
        )

        if not result.found:
            return {"found": False, "message": f"No FDA label found for '{drug_name}'."}

        return {
            "found": True,
            "drug_name": payload["drugName"],
            "manufacturer": result.manufacturer,
            "sections": {s.section: s.text for s in result.sections},
        }


server = AgentServer()


@server.rtc_session(agent_name="verix")
async def verix_session(ctx: JobContext):
    ctx.log_context_fields = {
        "room": ctx.room.name,
    }

    session = AgentSession(
        stt=inference.STT(model="assemblyai/assemblyai-stt-3-7-realtime-agent"),
        stt_context_options=STTContextOptions(
            keyterms=["Verix", "warfarin", "metformin", "atorvastatin", "lisinopril"],
            keyterm_detection={"enabled": True},
        ),
        tts=inference.TTS(
            model="fishaudio/s2.1-pro", voice="fa4c9eb3dccc4806b382b40d61c6b10a"
        ),
        turn_handling=TurnHandlingOptions(
            turn_detection=inference.TurnDetector(),
            preemptive_generation={"enabled": True},
        ),
        expressive=True,
    )

    await session.start(
        agent=VerixAgent(room=ctx.room),
        room=ctx.room,
        room_options=room_io.RoomOptions(
            audio_input=room_io.AudioInputOptions(
                noise_cancellation=ai_coustics.audio_enhancement(
                    model=ai_coustics.EnhancerModel.QUAIL_VF_S
                ),
            ),
        ),
    )

    await ctx.connect()

    await session.generate_reply(
        instructions=(
            "Greet the user as Verix in one short sentence, and ask what drug or "
            "medication question they have."
        )
    )


if __name__ == "__main__":
    cli.run_app(server)
