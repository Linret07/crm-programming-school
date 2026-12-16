package org.example.crmprogrammingschool.service;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.example.crmprogrammingschool.model.Order;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

@Service
public class ExcelService {

    public byte[] generateOrdersExcel(List<Order> orders) throws IOException {
        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet("Orders");

            String[] columns = {
                    "ID", "Name", "Surname", "Email", "Phone", "Age",
                    "Course", "Course Format", "Course Type", "Status",
                    "Sum", "Already Paid", "Group", "Created At", "Manager"
            };

            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < columns.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(columns[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowIdx = 1;
            for (Order order : orders) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(order.getId() != null ? order.getId() : "");
                row.createCell(1).setCellValue(order.getName() != null ? order.getName() : "");
                row.createCell(2).setCellValue(order.getSurname() != null ? order.getSurname() : "");
                row.createCell(3).setCellValue(order.getEmail() != null ? order.getEmail() : "");
                row.createCell(4).setCellValue(order.getPhone() != null ? order.getPhone() : "");
                row.createCell(5).setCellValue(order.getAge() != null ? String.valueOf(order.getAge()) : "");
                row.createCell(6).setCellValue(order.getCourse() != null ? order.getCourse() : "");
                row.createCell(7).setCellValue(order.getCourseFormat() != null ? order.getCourseFormat() : "");
                row.createCell(8).setCellValue(order.getCourseType() != null ? order.getCourseType() : "");
                row.createCell(9).setCellValue(order.getStatus() != null ? order.getStatus() : "New");
                row.createCell(10).setCellValue(order.getSum() != null ? String.valueOf(order.getSum()) : "");
                row.createCell(11).setCellValue(order.getAlreadyPaid() != null ? String.valueOf(order.getAlreadyPaid()) : "");
                row.createCell(12).setCellValue(order.getGroup() != null ? order.getGroup() : "");
                row.createCell(13).setCellValue(order.getCreatedAt() != null ? order.getCreatedAt() : "");
                row.createCell(14).setCellValue(order.getManager() != null ? order.getManager() : "");
            }

            for (int i = 0; i < columns.length; i++) {
                sheet.autoSizeColumn(i);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }
}
