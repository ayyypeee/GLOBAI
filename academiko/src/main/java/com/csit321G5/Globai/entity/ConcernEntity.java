package com.csit321G5.Globai.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "tblconcern")
public class ConcernEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int concernid;

    @ManyToOne
    @OnDelete(action = OnDeleteAction.CASCADE)
    @JoinColumn(name = "enrollmentid", nullable = false)
    private EnrollmentEntity enrollment;

    private String gradeitem;

    @Column(length = 1000)
    private String message;

    private String status;

    @Column(length = 1000)
    private String reply;

    private LocalDateTime datecreated;

    public ConcernEntity() {
    }

    public int getConcernid() { return concernid; }

    @JsonIgnore
    public EnrollmentEntity getEnrollment() { return enrollment; }
    public void setEnrollment(EnrollmentEntity enrollment) { this.enrollment = enrollment; }

    public int getEnrollmentid() { return enrollment.getEnrollmentid(); }

    public String getStudentname() { return enrollment.getStudent().getUser().getFullname(); }

    public String getGradeitem() { return gradeitem; }
    public void setGradeitem(String gradeitem) { this.gradeitem = gradeitem; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getReply() { return reply; }
    public void setReply(String reply) { this.reply = reply; }

    public LocalDateTime getDatecreated() { return datecreated; }
    public void setDatecreated(LocalDateTime datecreated) { this.datecreated = datecreated; }
}