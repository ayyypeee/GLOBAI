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
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "tblattendance", uniqueConstraints = @UniqueConstraint(columnNames = { "enrollmentid", "sessiondate" }))
public class AttendanceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int attendanceid;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "enrollmentid", nullable = false)
    private EnrollmentEntity enrollment;

    private LocalDate sessiondate;
    private String status;

    public AttendanceEntity() {
    }

    public int getAttendanceid() { return attendanceid; }

    @JsonIgnore
    public EnrollmentEntity getEnrollment() { return enrollment; }
    public void setEnrollment(EnrollmentEntity enrollment) { this.enrollment = enrollment; }

    public int getEnrollmentid() { return enrollment.getEnrollmentid(); }

    public LocalDate getSessiondate() { return sessiondate; }
    public void setSessiondate(LocalDate sessiondate) { this.sessiondate = sessiondate; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}