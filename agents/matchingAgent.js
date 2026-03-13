function createMatchingAgent(tutors, sessions) {
  function getTutorLoad(tutorId) {
    return sessions.filter((session) => session.tutorId === tutorId).length;
  }

  function calculateScore(student, tutor) {
    const subjectMatch = tutor.subjects.includes(student.subject) ? 50 : 0;
    const levelMatch = tutor.levels.includes(student.level) ? 20 : 0;
    const timeMatch = tutor.availability.includes(student.requestedTime) ? 20 : 0;
    const budgetFit = tutor.baseRate <= student.maxBudget ? 10 : -40;
    const loadPenalty = getTutorLoad(tutor.id) * 3;

    return subjectMatch + levelMatch + timeMatch + budgetFit - loadPenalty;
  }

  function matchStudent(student) {
    const rankedTutors = tutors
      .map((tutor) => ({
        tutor,
        score: calculateScore(student, tutor),
      }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score);

    if (rankedTutors.length === 0) {
      throw new Error(`No tutor match is available for student ${student.id}.`);
    }

    const topMatch = rankedTutors[0];

    return {
      tutor: topMatch.tutor,
      score: topMatch.score,
      alternatives: rankedTutors.slice(1, 3).map((entry) => entry.tutor),
      rationale: [
        `${topMatch.tutor.name} teaches ${student.subject}.`,
        `${topMatch.tutor.name} supports ${student.level} learners.`,
        `${topMatch.tutor.name} is available at ${student.requestedTime}.`,
      ],
    };
  }

  return {
    name: "MatchingAgent",
    matchStudent,
  };
}

module.exports = {
  createMatchingAgent,
};
