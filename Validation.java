package validation;

public class Validation {
    public boolean isValidUsername(String username) {
        return username != null && !username.trim().isEmpty()
                && username.trim().length() >= 3;
    }

    public boolean isValidPassword(String password) {
        return password != null && !password.trim().isEmpty()
                && password.length() >= 6;
    }
}
