const tutors = require("../data/tutors.json");
const students = require("../data/students.json");
const sessions = require("../data/sessions.json");
const { createMatchingAgent } = require("./matchingAgent");
const { createSchedulingAgent } = require("./schedulingAgent");
const { createPricingAgent } = require("./pricingAgent");

function createManagerAgent({
  tutorCatalog = tutors,
  studentCatalog = students,
  existingSessions = sessions,
} = {}) {
  const matchingAgent = createMatchingAgent(tutorCatalog, existingSessions);
  const schedulingAgent = createSchedulingAgent(existingSessions);
  const pricingAgent = createPricingAgent(existingSessions);

  function onboardStudent(studentId) {
    const student = studentCatalog.find((entry) => entry.id === studentId);

    if (!student) {
      throw new Error(`Student ${studentId} was not found.`);
    }

    const match = matchingAgent.matchStudent(student);
    const priceQuote = pricingAgent.quoteSession({
      tutor: match.tutor,
      subject: student.subject,
      requestedTime: student.requestedTime,
    });
    const session = schedulingAgent.scheduleSession({
      student,
      tutor: match.tutor,
      requestedTime: student.requestedTime,
      priceQuote,
    });

    return {
      student,
      match,
      priceQuote,
      session,
    };
  }

  function processAllStudents() {
    return studentCatalog.map((student) => onboardStudent(student.id));
  }

  function getDemandReport() {
    return pricingAgent.getDemandReport(tutorCatalog);
  }

  return {
    name: "ManagerAgent",
    responsibilities: [
      "match students to tutors",
      "schedule sessions",
      "adjust pricing based on demand",
    ],
    onboardStudent,
    processAllStudents,
    getDemandReport,
  };
}

module.exports = {
  createManagerAgent,
};
