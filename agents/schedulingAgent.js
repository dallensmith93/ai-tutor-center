function createSchedulingAgent(sessions) {
  let nextSessionNumber = sessions.length + 1;

  function buildSessionId() {
    const id = `session-${String(nextSessionNumber).padStart(3, "0")}`;
    nextSessionNumber += 1;
    return id;
  }

  function isSlotTaken(tutorId, requestedTime) {
    return sessions.some(
      (session) =>
        session.tutorId === tutorId &&
        session.scheduledTime === requestedTime &&
        session.status !== "cancelled",
    );
  }

  function scheduleSession({ student, tutor, requestedTime, priceQuote }) {
    const scheduledTime = isSlotTaken(tutor.id, requestedTime)
      ? tutor.availability.find((slot) => !isSlotTaken(tutor.id, slot))
      : requestedTime;

    if (!scheduledTime) {
      throw new Error(`No open session slot is available for tutor ${tutor.id}.`);
    }

    const session = {
      id: buildSessionId(),
      studentId: student.id,
      tutorId: tutor.id,
      subject: student.subject,
      scheduledTime,
      price: priceQuote.finalRate,
      pricingTier: priceQuote.demandTier,
      status: "scheduled",
    };

    sessions.push(session);
    return session;
  }

  return {
    name: "SchedulingAgent",
    scheduleSession,
  };
}

module.exports = {
  createSchedulingAgent,
};
