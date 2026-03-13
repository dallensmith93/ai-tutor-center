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
      .map((tutor) => ({ tutor, score: calculateScore(student, tutor) }))
      .filter((entry) => entry.score > 0)
      .sort((left, right) => right.score - left.score);

    if (rankedTutors.length === 0) {
      throw new Error(`No tutor match is available for student ${student.id}.`);
    }

    const topMatch = rankedTutors[0];

    return {
      tutor: topMatch.tutor,
      score: topMatch.score,
      rationale: [
        `${topMatch.tutor.name} teaches ${student.subject}.`,
        `${topMatch.tutor.name} supports ${student.level} learners.`,
        `${topMatch.tutor.name} is available at ${student.requestedTime}.`,
      ],
    };
  }

  return { matchStudent };
}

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

  return { scheduleSession };
}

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

    return {
      finalRate: Number((tutor.baseRate * demand.multiplier * subjectPremium).toFixed(2)),
      demandTier: demand.demandTier,
    };
  }

  function getDemandReport(tutors) {
    return tutors.map((tutor) => {
      const demand = getDemandMultiplier(tutor, tutor.availability[0]);

      return {
        tutorName: tutor.name,
        demandTier: demand.demandTier,
        currentRate: Number((tutor.baseRate * demand.multiplier).toFixed(2)),
        bookedSessions: sessions.filter((session) => session.tutorId === tutor.id).length,
      };
    });
  }

  return {
    quoteSession,
    getDemandReport,
  };
}

function createManagerAgent({ tutors, students, sessions }) {
  const scheduledSessions = structuredClone(sessions);
  const matchingAgent = createMatchingAgent(tutors, scheduledSessions);
  const schedulingAgent = createSchedulingAgent(scheduledSessions);
  const pricingAgent = createPricingAgent(scheduledSessions);

  function processAllStudents() {
    return students.map((student) => {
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
    });
  }

  return {
    name: "ManagerAgent",
    responsibilities: [
      "match students to tutors",
      "schedule sessions",
      "adjust pricing based on demand",
    ],
    processAllStudents,
    getDemandReport() {
      return pricingAgent.getDemandReport(tutors);
    },
  };
}

async function loadData() {
  const [tutors, students, sessions] = await Promise.all([
    fetch("/data/tutors.json").then((response) => response.json()),
    fetch("/data/students.json").then((response) => response.json()),
    fetch("/data/sessions.json").then((response) => response.json()),
  ]);

  return { tutors, students, sessions };
}

function renderResponsibilities(items) {
  const list = document.querySelector("#responsibilities");
  list.replaceChildren(
    ...items.map((item) => {
      const node = document.createElement("li");
      node.textContent = item;
      return node;
    }),
  );
}

function renderDemandReport(report) {
  const host = document.querySelector("#demand-report");
  const template = document.querySelector("#demand-card-template");
  const cards = report.map((entry) => {
    const fragment = template.content.cloneNode(true);
    fragment.querySelector('[data-role="name"]').textContent = entry.tutorName;

    const tier = fragment.querySelector('[data-role="tier"]');
    tier.textContent = entry.demandTier;
    if (entry.demandTier === "high") {
      tier.classList.add("tier-high");
    }

    fragment.querySelector('[data-role="rate"]').textContent = `$${entry.currentRate}/hr`;
    fragment.querySelector('[data-role="bookings"]').textContent =
      `${entry.bookedSessions} booked session${entry.bookedSessions === 1 ? "" : "s"}`;
    return fragment;
  });

  host.replaceChildren(...cards);
}

function renderSessions(results) {
  const host = document.querySelector("#session-results");
  const template = document.querySelector("#session-card-template");
  const cards = results.map((result) => {
    const fragment = template.content.cloneNode(true);
    fragment.querySelector('[data-role="student"]').textContent = result.student.name;
    fragment.querySelector('[data-role="subject"]').textContent =
      `${result.student.subject} • ${result.student.level}`;
    fragment.querySelector('[data-role="score"]').textContent = `Score ${result.match.score}`;
    fragment.querySelector('[data-role="tutor"]').textContent = result.match.tutor.name;
    fragment.querySelector('[data-role="time"]').textContent = result.session.scheduledTime;
    fragment.querySelector('[data-role="price"]').textContent = `$${result.priceQuote.finalRate}`;
    fragment.querySelector('[data-role="demand"]').textContent = result.priceQuote.demandTier;
    fragment.querySelector('[data-role="rationale"]').textContent =
      result.match.rationale.join(" ");
    return fragment;
  });

  host.replaceChildren(...cards);
}

async function main() {
  const button = document.querySelector("#run-manager");
  const status = document.querySelector("#status-pill");
  const data = await loadData();
  const manager = createManagerAgent(data);

  renderResponsibilities(manager.responsibilities);
  renderDemandReport(manager.getDemandReport());

  button.addEventListener("click", () => {
    const freshManager = createManagerAgent(data);
    const results = freshManager.processAllStudents();
    renderSessions(results);
    renderDemandReport(freshManager.getDemandReport());
    status.textContent = "Processed";
  });
}

main().catch((error) => {
  const status = document.querySelector("#status-pill");
  status.textContent = "Error";
  console.error(error);
});
