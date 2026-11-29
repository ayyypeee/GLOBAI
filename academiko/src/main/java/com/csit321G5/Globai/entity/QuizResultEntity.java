package com.csit321G5.Globai.entity;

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
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "tblquizresult", uniqueConstraints = @UniqueConstraint(columnNames = { "quizid", "enrollmentid" }))
public class QuizResultEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int resultid;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "quizid", nullable = false)
    private QuizEntity quiz;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "enrollmentid", nullable = false)
    private EnrollmentEntity enrollment;

    private Double score;

    public QuizResultEntity() {
    }

    public int getResultid() { return resultid; }

    @JsonIgnore
    public QuizEntity getQuiz() { return quiz; }
    public void setQuiz(QuizEntity quiz) { this.quiz = quiz; }

    public int getQuizid() { return quiz.getQuizid(); }

    @JsonIgnore
    public EnrollmentEntity getEnrollment() { return enrollment; }
    public void setEnrollment(EnrollmentEntity enrollment) { this.enrollment = enrollment; }

    public int getEnrollmentid() { return enrollment.getEnrollmentid(); }

    public Double getScore() { return score; }
    public void setScore(Double score) { this.score = score; }
}