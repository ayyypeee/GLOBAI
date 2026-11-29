package com.csit321G5.Globai.dto;

import java.time.LocalDate;

public record QuizRequest(String coursecode, String title, LocalDate duedate, int totalpoints) {
}