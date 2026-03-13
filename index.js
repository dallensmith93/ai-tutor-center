const { createManagerAgent } = require("./agents/managerAgent");

const manager = createManagerAgent();
const results = manager.processAllStudents();

console.log(
  JSON.stringify(
    {
      manager: manager.name,
      responsibilities: manager.responsibilities,
      demandReport: manager.getDemandReport(),
      scheduledSessions: results.map((result) => ({
        student: result.student.name,
        tutor: result.match.tutor.name,
        scheduledTime: result.session.scheduledTime,
        finalRate: result.priceQuote.finalRate,
        demandTier: result.priceQuote.demandTier,
      })),
    },
    null,
    2,
  ),
);
