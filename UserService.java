package service;

import model.User;
import validation.Validation;

public class UserService {
    private User registeredUser;
    private Validation validation;

    public UserService() {
        validation = new Validation();
    }

    public boolean registerUser(String username, String password) {
        if (!validation.isValidUsername(username)) {
            System.out.println("Invalid username. Username must contain at least 3 characters.");
            return false;
        }
        if (!validation.isValidPassword(password)) {
            System.out.println("Invalid password. Password must contain at least 6 characters.");
            return false;
        }

        registeredUser = new User(username.trim(), password);
        System.out.println("User registered successfully!");
        return true;
    }

    public boolean loginUser(String username, String password) {
        if (registeredUser == null || username == null || password == null) {
            return false;
        }

        return registeredUser.getUsername().equals(username.trim())
                && registeredUser.getPassword().equals(password);
    }
}
