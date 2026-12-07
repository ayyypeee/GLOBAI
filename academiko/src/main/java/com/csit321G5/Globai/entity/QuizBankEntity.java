package com.csit321G5.Globai.entity;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tblquizbank")
public class QuizBankEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int quizbankid;

    @JsonIgnore
    @OneToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "coursecode", nullable = false, unique = true)
    private CourseEntity course;

    // every quiz of the class (questions, answer keys, settings) as a JSON array
    @Column(columnDefinition = "LONGTEXT")
    private String quizzes;

    public QuizBankEntity() {
    }

    public int getQuizbankid() { return quizbankid; }

    public CourseEntity getCourse() { return course; }
    public void setCourse(CourseEntity course) { this.course = course; }

    public String getQuizzes() { return quizzes; }
    public void setQuizzes(String quizzes) { this.quizzes = quizzes; }
}

//new