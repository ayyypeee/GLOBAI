package com.csit321G5.Globai.dto;

import java.time.LocalDate;

public record QuizView(int quizid, String title, LocalDate duedate, int totalpoints, Double score) {
}