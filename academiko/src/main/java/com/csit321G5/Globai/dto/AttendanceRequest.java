package com.csit321G5.Globai.dto;

import java.time.LocalDate;
import java.util.List;

public record AttendanceRequest(String coursecode, LocalDate sessiondate, List<Mark> marks) {

    public record Mark(int enrollmentid, String status) {
    }
}