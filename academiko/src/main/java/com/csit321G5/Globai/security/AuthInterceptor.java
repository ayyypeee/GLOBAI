package com.csit321G5.Globai.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.csit321G5.Globai.entity.UserEntity;
import com.csit321G5.Globai.exception.ApiError;
import com.csit321G5.Globai.repository.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Every request except login and registration must carry a valid token of an approved account.
 * The account is re-read on each request, so rejecting someone in the admin page cuts access at once.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    @Autowired
    TokenService tokens;

    @Autowired
    UserRepository urepo;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path.equals("/user/api/login") || path.equals("/user/api/postNewUser")) {
            return true;
        }

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw ApiError.unauthorized("Please log in first.");
        }
        Integer userid = tokens.verify(header.substring(7).trim());
        if (userid == null) {
            throw ApiError.unauthorized("Your session has expired. Please log in again.");
        }
        UserEntity user = urepo.findById(userid).orElse(null);
        if (user == null || !user.isApproved()) {
            throw ApiError.unauthorized("Your account is not active.");
        }
        request.setAttribute(Access.USER_ATTRIBUTE, user);
        return true;
    }
}
