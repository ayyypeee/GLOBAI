package com.csit321G5.Globai.entity;

import java.time.LocalDate;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tblquiz")
public class QuizEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int quizid;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "coursecode", nullable = false)
    private CourseEntity course;

    private String title;
    private LocalDate duedate;
    private int totalpoints;

    public QuizEntity() {
    }

    public int getQuizid() { return quizid; }

    @JsonIgnore
    public CourseEntity getCourse() { return course; }
    public void setCourse(CourseEntity course) { this.course = course; }

    public String getCoursecode() { return course.getCoursecode(); }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public LocalDate getDuedate() { return duedate; }
    public void setDuedate(LocalDate duedate) { this.duedate = duedate; }

    public int getTotalpoints() { return totalpoints; }
    public void setTotalpoints(int totalpoints) { this.totalpoints = totalpoints; }
}