
const PDFDocument = require("pdfkit");

const generateReceipt = (booking, user, transactionId, transaction) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 0
            });

            const buffers = [];

            doc.on("data", buffers.push.bind(buffers));
            doc.on("end", () => resolve(Buffer.concat(buffers)));
            doc.on("error", reject);

            const teal = "#0d9488";
            const dark = "#1e293b";
            const gray = "#64748b";
            const light = "#e6f7f5";
            const border = "#b2e5df";
            const green = "#16a34a";

            const formatDate = (date) => {
                if (!date) return "N/A";

                return new Date(date).toLocaleString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                });
            };

            const drawCross = (x, y) => {
                doc.roundedRect(x, y, 42, 42, 9).fill(teal);

                doc.rect(x + 17, y + 9, 8, 24).fill("#ffffff");
                doc.rect(x + 9, y + 17, 24, 8).fill("#ffffff");
            };

            const drawSection = (title, y, height, iconType) => {
                doc.roundedRect(35, y, 525, height, 12)
                    .lineWidth(1)
                    .strokeColor(border)
                    .stroke();

                doc.roundedRect(35, y, 525, 45, 12)
                    .fill(light);

                doc.rect(35, y + 30, 525, 15).fill(light);

                doc.circle(68, y + 23, 17).fill(teal);

                doc.fillColor("#ffffff")
                    .font("Helvetica-Bold")
                    .fontSize(13);

                if (iconType === "patient") {
                    doc.circle(68, y + 17, 5).fill("#ffffff");
                    doc.roundedRect(59, y + 24, 18, 9, 5).fill("#ffffff");
                } else if (iconType === "booking") {
                    doc.rect(59, y + 14, 18, 17)
                        .lineWidth(2)
                        .strokeColor("#ffffff")
                        .stroke();

                    doc.moveTo(59, y + 20)
                        .lineTo(77, y + 20)
                        .strokeColor("#ffffff")
                        .stroke();
                } else {
                    doc.roundedRect(57, y + 16, 22, 14, 3)
                        .lineWidth(2)
                        .strokeColor("#ffffff")
                        .stroke();

                    doc.moveTo(57, y + 22)
                        .lineTo(79, y + 22)
                        .strokeColor("#ffffff")
                        .stroke();
                }

                doc.font("Helvetica-BoldOblique")
                    .fontSize(14)
                    .fillColor(teal)
                    .text(title, 98, y + 13);
            };

            const drawRow = (label, value, y) => {
                doc.font("Helvetica")
                    .fontSize(10)
                    .fillColor(gray)
                    .text(label, 58, y, {
                        width: 150
                    });

                doc.font("Helvetica")
                    .fontSize(10)
                    .fillColor(dark)
                    .text(":", 215, y);

                doc.font("Helvetica-Bold")
                    .fontSize(10)
                    .fillColor(dark)
                    .text(String(value || "N/A"), 235, y, {
                        width: 285,
                        align: "left",
                        lineBreak: false,
                        ellipsis: true
                    });
            };

            doc.rect(0, 0, 595, 842).fill("#ffffff");

            doc.path("M0 0 L595 0 L595 12 Q450 65 300 25 Q120 -5 0 100 Z")
                .fill("#e6f7f5");

            doc.path("M0 0 L245 0 Q150 55 0 65 Z")
                .fill(teal);

            drawCross(40, 65);

            doc.font("Helvetica-Bold")
                .fontSize(29)
                .fillColor(dark)
                .text("Rapid", 95, 67, {
                    continued: true
                });

            doc.fillColor(teal).text("Care");

            doc.moveTo(390, 65)
                .lineTo(390, 115)
                .lineWidth(1)
                .strokeColor(border)
                .stroke();

            doc.roundedRect(420, 72, 125, 36, 18)
                .fill("#e6f7f5");

            doc.circle(440, 90, 10).fill(green);

            doc.moveTo(435, 90)
                .lineTo(439, 94)
                .lineTo(446, 85)
                .lineWidth(2)
                .strokeColor("#ffffff")
                .stroke();

            doc.font("Helvetica-Bold")
                .fontSize(12)
                .fillColor(teal)
                .text("PAID", 458, 83);

            doc.font("Helvetica-Bold")
                .fontSize(25)
                .fillColor(teal)
                .text("PAYMENT RECEIPT", 40, 155);

            doc.moveTo(40, 195)
                .lineTo(555, 195)
                .lineWidth(2)
                .strokeColor(teal)
                .stroke();

            drawSection("Patient Information", 220, 130, "patient");

            drawRow("Patient Name", booking.patientName, 278);
            drawRow("Phone Number", booking.patientPhone, 305);
            drawRow("Email Address", user.UserEmail, 332);

            drawSection("Booking Information", 355, 130, "booking");

            drawRow("Booking ID", booking._id, 413);
            drawRow("Booking Type", booking.bookingType, 440);
            drawRow("Booking Date", formatDate(booking.createdAt), 467);

            drawSection("Payment Details", 490, 130, "payment");

            drawRow("Transaction ID", transactionId, 548);
            drawRow("Payment Date", formatDate(transaction?.paidAt), 575);
            drawRow("Payment Amount", `BDT ${Number(transaction?.amount || 0).toFixed(2)}`, 602);

            doc.roundedRect(35, 635, 525, 80, 13)
                .fill(light);

            doc.font("Helvetica-Bold")
                .fontSize(16)
                .fillColor(dark)
                .text("TOTAL PAID", 55, 655);

            doc.font("Helvetica-Bold")
                .fontSize(27)
                .fillColor(teal)
                .text(
                    `BDT ${Number(transaction?.amount || 0).toFixed(2)}`,
                    55,
                    680
                );

            doc.moveTo(340, 645)
                .lineTo(340, 705)
                .lineWidth(1)
                .strokeColor(border)
                .stroke();

            doc.circle(380, 675, 17).fill(green);

            doc.moveTo(372, 675)
                .lineTo(378, 681)
                .lineTo(389, 668)
                .lineWidth(3)
                .strokeColor("#ffffff")
                .stroke();

            doc.font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(dark)
                .text("Payment Status", 408, 661);

            doc.font("Helvetica-Bold")
                .fontSize(12)
                .fillColor(green)
                .text("Successfully Paid", 408, 680);

            doc.moveTo(40, 745)
                .lineTo(235, 745)
                .lineWidth(2)
                .strokeColor(teal)
                .stroke();

            doc.circle(297, 745, 17).fill(teal);

            doc.font("Helvetica-Bold")
                .fontSize(20)
                .fillColor("#ffffff")
                .text("+", 289, 733, {
                    width: 16,
                    align: "center"
                });

            doc.moveTo(360, 745)
                .lineTo(555, 745)
                .lineWidth(2)
                .strokeColor(teal)
                .stroke();

            doc.font("Helvetica-BoldOblique")
                .fontSize(14)
                .fillColor(teal)
                .text("Thank You for Choosing RapidCare!", 40, 775, {
                    width: 515,
                    align: "center"
                });


            doc.path("M0 830 Q150 790 300 825 Q450 860 595 815 L595 842 L0 842 Z")
                .fill(teal);

            doc.end();

        } catch (error) {
            reject(error);
        }
    });
};

module.exports = generateReceipt;
