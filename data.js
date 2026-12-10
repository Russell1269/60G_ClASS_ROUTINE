export const timeSlots = [
  { slot: 1, start: "08:30", end: "09:50" },
  { slot: 2, start: "09:50", end: "11:10" },
  { slot: 3, start: "11:10", end: "12:30" },
  { slot: 4, start: "13:00", end: "14:20" },
  { slot: 5, start: "14:20", end: "15:40" },
  { slot: 6, start: "15:40", end: "17:00" },
];

export const routine60F = {
  batch: "60-F",
  semester: "Fall 2026",
  department: "CSE",
  effectiveFrom: "2026-09-14",
  days: {
    Monday: [
      {
        courseCode: "BUS0411301",
        courseTitle: "FINANCIAL AND MANAGERIAL ACCOUNTING",
        teacher: "WHA",
        type: "Theory",
        room: "0022 (B106/2)",
        slot: 2,
      },
      {
        courseCode: "CSE0613403",
        courseTitle: "SOFTWARE TESTING AND QUALITY ASSURANCE",
        teacher: "SNS",
        type: "Theory",
        room: "6170 (614)",
        slot: 3,
      },
      {
        courseCode: "MIS0611403",
        courseTitle: "SYSTEM AUDITING AND MAINTENANCE",
        teacher: "SID",
        type: "Theory",
        room: "5070 (502)",
        slot: 4,
      },
      {
        courseCode: "CSE0612401",
        courseTitle: "SWITCHING AND ROUTING",
        teacher: "DMA",
        type: "Lab",
        room: "Lab 5180 (511)",
        slot: 5,
      },
    ],
    Tuesday: [
      {
        courseCode: "CSE0613403",
        courseTitle: "SOFTWARE TESTING AND QUALITY ASSURANCE",
        teacher: "SNS",
        type: "Theory",
        room: "0023 (B108)",
        slot: 2,
      },
      {
        courseCode: "CSE0612401",
        courseTitle: "SWITCHING AND ROUTING",
        teacher: "DMA",
        type: "Theory",
        room: "6020 (607)",
        slot: 3,
      },
      {
        courseCode: "CSE0612405",
        courseTitle: "INTERNET OF THINGS (IOT)",
        teacher: "MNR",
        type: "Theory",
        room: "5020 (507)",
        slot: 4,
      },
      {
        courseCode: "CSE0612405",
        courseTitle: "INTERNET OF THINGS (IOT)",
        teacher: "MNR",
        type: "Theory",
        room: "4020 (407)",
        slot: 5,
      },
      // {
      //   courseCode: "CSE0613403",
      //   courseTitle: "SOFTWARE TESTING AND QUALITY ASSURANCE",
      //   teacher: "SNS",
      //   type: "Theory",
      //   room: "0022 (B106/2)",
      //   slot: 5,
      // },
    ],
    Wednesday: [],
    Thursday: [
      {
        courseCode: "BUS0411301",
        courseTitle: "FINANCIAL AND MANAGERIAL ACCOUNTING",
        teacher: "WHA",
        type: "Theory",
        room: "0023 (B108)",
        slot: 2,
      },
      // {
      //   courseCode: "CSE0612405",
      //   courseTitle: "INTERNET OF THINGS (IOT)",
      //   teacher: "TBA-3",
      //   type: "Theory",
      //   room: "5020 (507)",
      //   slot: 3,
      // },
      {
        courseCode: "MIS0611403",
        courseTitle: "SYSTEM AUDITING AND MAINTENANCE",
        teacher: "SID",
        type: "Theory",
        room: "5020 (507)",
        slot: 3,
      },
    ],
  },
};

export const weekday = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const daysOfWeek = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
];

export const exams = [
  {
    datetime: "2026-12-21T14:45",
    courseCode: "BUS0411301",
    courseTitle: "FINANCIAL AND MANAGERIAL ACCOUNTING",
    type: "Final-Term",
    venue: "",
  },
  {
    datetime: "2026-12-23T09:30",
    courseCode: "CSE0613403",
    courseTitle: "SOFTWARE TESTING AND QUALITY ASSURANCE",
    type: "Final-Term",
    venue: "",
  },
  {
    datetime: "2026-12-28T09:30",
    courseCode: "MIS0611403",
    courseTitle: "SYSTEM AUDITING AND MAINTENANCE",
    type: "Final-Term",
    venue: "",
  },
  {
    datetime: "2026-12-30T09:30",
    courseCode: "CSE0612405",
    courseTitle: "INTERNET OF THINGS (IOT)",
    type: "Final-Term",
    venue: "",
  },
];
// ``` *(Note: Room/venue numbers are not included in this PDF, so `venue` fields are left empty.)*[cite: 2, 3, 4, 5]
