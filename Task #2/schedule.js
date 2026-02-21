const schedule = [
	{ time: "09:00 - 10:30", subject: "Математика" },
	{ time: "10:45 - 12:15", subject: "Физика" },
	{ time: "13:00 - 14:30", subject: "Химия" }
];

const container = document.getElementById("schedule");

const title = document.createElement("h2");
title.textContent = "Понедельник";
container.appendChild(title);

const table = document.createElement("table");
table.border = "1";

const headerRow = document.createElement("tr");
["Время", "Предмет"].forEach((text) => {
	const th = document.createElement("th");
	th.textContent = text;
	headerRow.appendChild(th);
});
table.appendChild(headerRow);

schedule.forEach((lesson) => {
	const row = document.createElement("tr");

	const timeCell = document.createElement("td");
	timeCell.textContent = lesson.time;
	row.appendChild(timeCell);

	const subjectCell = document.createElement("td");
	subjectCell.textContent = lesson.subject;
	row.appendChild(subjectCell);

	table.appendChild(row);
});

container.appendChild(table);
