import type { EducationType, JobType, PatentType } from "../../../data/datatypes";

export const MOCK_JOBS: JobType[] = [
  {
    title: "Distinguished Engineer",
    company: "Verizon",
    isCurrent: true,
    start: "Feb 2023",
    end: "Present",
    description:
      "Developing 5G applications for industrial robotics and autonomous vehicles, lab lead for consumer innovation",
    detail:
      "I'm a software developer primarily researching novel applications that use or enable 5G, edge compute, artificial intelligence and robotics. I've worked with a wide range of robots that include indoor/outdoor AMRs, pallet movers, telepresence AMRs, quadrupeds, arms, drones, educational robots and autonomous vehicles.",
    skills: [
      "AMRs",
      "Autonomous Vehicles",
      "Firebase",
      "Full Stack",
      "React",
      "Edge Robotics",
      "RAG Pipelines",
    ],
  },
  {
    title: "Principal Engineer",
    company: "Verizon",
    isCurrent: false,
    start: "Nov 2019",
    end: "Jan 2023",
    description:
      "Researching novel robotic applications using 5G, edge compute and AI",
    skills: [
      "ROS",
      "Python",
      "5G mmWave",
      "Mobile Edge Compute",
      "Edge Robotics",
    ],
  },
  {
    title: "Robotics Researcher",
    company: "Siemens",
    isCurrent: false,
    start: "Jul 2018",
    end: "Jul 2019",
    description:
      "Autonomous indoor vertical farming, end-effector tooling design, robot arm dexterity research",
    skills: ["CAD", "Python", "Mobile Manipulation", "Algorithms"],
  },
  {
    title: "Software Implementation Consultant",
    company: "FAST Enterprises",
    isCurrent: false,
    start: "Jul 2015",
    end: "Jul 2017",
    description:
      "Developing online tax return forms for Washington DC using SQL and Visual Basic",
    skills: ["BASIC", "SQL"],
  },
];

export const MOCK_PATENTS: PatentType[] = [
  {
    id: "PW5RwONTuc12S8UDYozH",
    status: "granted",
    number: "12466061",
    year: 2025,
    title: "Management of Autonomous Mobile Device Connections",
    description:
      "Proactive behavior of wireless connection establishment and logging for AMRs",
    url: "https://ppubs.uspto.gov/api/pdf/downloadPdf/12466061?requestToken=eyJzdWIiOiJiZGU5YWJhOC0xNTY1LTRkM2QtOGJiMi1jYmY4ZjkyMmM1ZjciLCJ2ZXIiOiJmZjdlYjllZS1hMGE3LTQ3YjAtOTIxNC0wYjYyZjFjMzBiMzQiLCJleHAiOjB9",
  },
  {
    id: "pNz8M0vqo7KEL9CHs1Ui",
    status: "granted",
    number: "12243433",
    year: 2025,
    title: "Systems & Methods for Indoor Positioning of Uncrewed Aerial Vehicles",
    description:
      "Indoor localization and navigation of drones that require an outdoor GPS signal",
    url: "https://ppubs.uspto.gov/api/pdf/downloadPdf/12243433?requestToken=eyJzdWIiOiJiZGU5YWJhOC0xNTY1LTRkM2QtOGJiMi1jYmY4ZjkyMmM1ZjciLCJleHAiOjB9",
  },
  {
    id: "Vgz4sf6u65nJICiJTz3Q",
    status: "submitted",
    year: 2024,
    title:
      "System & Method for Unified Map Alignment and Coordinate Transformation Across Multiple Data Formats",
    description:
      "A novel method for linking and managing maps of arbitrary data formats into a common map distribution service",
  },
  {
    id: "glFvhUvhUGIPjCHcHKm9",
    status: "submitted",
    year: 2020,
    title: "Systems & Methods for Centralized Control of a Fleet of Robotic Devices",
    description:
      "Orchestration of multiple AMRs to complete one or more tasks",
  },
];

export const MOCK_EDUCATION: EducationType[] = [
  {
    id: "northwestern",
    degree: {
      short: "MS",
      long: "Master of Science",
    },
    field: "Robotics",
    school: "Northwestern University",
    start: 2017,
    end: 2018,
  },
  {
    id: "gwu",
    degree: {
      short: "BS",
      long: "Bachelor of Science",
    },
    field: "Biomedical Engineering",
    school: "The George Washington University",
    start: 2011,
    end: 2015,
  },
  {
    id: "bogazici",
    degree: {
      short: "Abroad",
      long: "Study Abroad",
    },
    field: "Electrical Engineering",
    school: "Boğaziçi University",
    start: 2013,
    end: 2014,
  },
];
