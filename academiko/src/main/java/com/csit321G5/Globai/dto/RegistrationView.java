package com.csit321G5.Globai.dto;

/** One registration shown in the admin approval page. */
public record RegistrationView(
        int userid,
        String username,
        String fullname,
        String email,
        String role,
        String status,
        String program,
        Integer yearlevel,
        String department) {
}
