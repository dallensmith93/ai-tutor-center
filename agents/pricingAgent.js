function createPricingAgent(sessions) {
  function getDemandMultiplier(tutor, requestedTime) {
    const tutorSessions = sessions.filter((session) => session.tutorId === tutor.id);
    const sameSlotDemand = tutorSessions.filter(
      (session) => session.scheduledTime === requestedTime,
    ).length;
    const overallLoad = tutorSessions.length;

    if (sameSlotDemand >= 2 || overallLoad >= 5) {
      return { multiplier: 1.25, demandTier: "high" };
    }

    if (sameSlotDemand === 1 || overallLoad >= 3) {
      return { multiplier: 1.1, demandTier: "medium" };
    }

    return { multiplier: 1, demandTier: "normal" };
  }

  function quoteSession({ tutor, subject, requestedTime }) {
    const subjectPremium = tutor.subjects.includes(subject) && tutor.specialties.includes(subject)
      ? 1.05
      : 1;
    const demand = getDemandMultiplier(tutor, requestedTime);
    const finalRate = Number((tutor.baseRate * demand.multiplier * subjectPremium).toFixed(2));

    return {
      tutorId: tutor.id,
      baseRate: tutor.baseRate,
      finalRate,
      demandTier: demand.demandTier,
      demandMultiplier: demand.multiplier,
      subjectPremium,
    };
  }

  function getDemandReport(tutors) {
    return tutors.map((tutor) => {
      const demand = getDemandMultiplier(tutor, tutor.availability[0]);

      return {
        tutorId: tutor.id,
        tutorName: tutor.name,
        currentRate: Number((tutor.baseRate * demand.multiplier).toFixed(2)),
        demandTier: demand.demandTier,
        bookedSessions: sessions.filter((session) => session.tutorId === tutor.id).length,
      };
    });
  }

  return {
    name: "PricingAgent",
    quoteSession,
    getDemandReport,
  };
}

module.exports = {
  createPricingAgent,
};
