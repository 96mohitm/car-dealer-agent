"""CrewAI crew factory — extended in a later phase with LLM-backed agents."""

from crewai import Agent, Crew, Process, Task


def build_autobdc_crew() -> Crew:
    qualification = Agent(
        role="Qualification Specialist",
        goal="Extract purchase intent from inbound lead messages",
        backstory="Expert used-car BDC qualifier for Indian dealerships.",
        verbose=False,
    )
    appointment = Agent(
        role="Appointment Coordinator",
        goal="Extract confirmed appointment details from call transcripts",
        backstory="Schedules showroom and home visits efficiently.",
        verbose=False,
    )

    qualify_task = Task(
        description="Qualify the lead using inbound message and vehicle context.",
        expected_output="Budget, timeline, intent score, and summary.",
        agent=qualification,
    )
    appointment_task = Task(
        description="Extract appointment date, time, and type from transcript.",
        expected_output="Confirmed appointment details.",
        agent=appointment,
        context=[qualify_task],
    )

    return Crew(
        agents=[qualification, appointment],
        tasks=[qualify_task, appointment_task],
        process=Process.sequential,
        verbose=False,
    )
