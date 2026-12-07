package com.csit321G5.Globai.entity;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tblquizattempt")
public class QuizAttemptEntity {

    // id created by the app when the student starts the quiz
    @Id
    @Column(length = 64)
    private String attemptid;

    @JsonIgnore
    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "coursecode", nullable = false)
    private CourseEntity course;

    @Column(length = 64)
    private String quizid;

    // the student's userid
    @Column(length = 32)
    private String studentid;

    // answers, status, teacher point edits and comment as JSON
    @Column(columnDefinition = "LONGTEXT")
    private String data;

    public QuizAttemptEntity() {
    }

    public String getAttemptid() { return attemptid; }
    public void setAttemptid(String attemptid) { this.attemptid = attemptid; }

    public CourseEntity getCourse() { return course; }
    public void setCourse(CourseEntity course) { this.course = course; }

    public String getQuizid() { return quizid; }
    public void setQuizid(String quizid) { this.quizid = quizid; }

    public String getStudentid() { return studentid; }
    public void setStudentid(String studentid) { this.studentid = studentid; }

    public String getData() { return data; }
    public void setData(String data) { this.data = data; }
}