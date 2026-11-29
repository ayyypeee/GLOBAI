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
@Table(name = "tblgrade", uniqueConstraints = @UniqueConstraint(columnNames = { "enrollmentid", "category" }))
public class GradeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int gradeid;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "enrollmentid", nullable = false)
    private EnrollmentEntity enrollment;

    private String category;
    private Double score;

    public GradeEntity() {
    }

    public int getGradeid() { return gradeid; }

    @JsonIgnore
    public EnrollmentEntity getEnrollment() { return enrollment; }
    public void setEnrollment(EnrollmentEntity enrollment) { this.enrollment = enrollment; }

    public int getEnrollmentid() { return enrollment.getEnrollmentid(); }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Double getScore() { return score; }
    public void setScore(Double score) { this.score = score; }
}