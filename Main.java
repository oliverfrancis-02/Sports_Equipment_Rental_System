package main;

import java.util.Scanner;
import service.UserService;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        UserService userService = new UserService();

        System.out.println("==============================================");
        System.out.println(" ONLINE SPORTS EQUIPMENT RENTAL MANAGEMENT SYSTEM");
        System.out.println("==============================================");
        System.out.println("PHASE 1 - CORE APPLICATION SETUP AND DESIGN");

        System.out.println("\n----- USER REGISTRATION -----");
        System.out.print("Enter Username: ");
        String username = scanner.nextLine();
        System.out.print("Enter Password: ");
        String password = scanner.nextLine();

        if (!userService.registerUser(username, password)) {
            System.out.println("Registration failed.");
            scanner.close();
            return;
        }

        System.out.println("\n----- USER LOGIN -----");
        System.out.print("Enter Username: ");
        String loginUsername = scanner.nextLine();
        System.out.print("Enter Password: ");
        String loginPassword = scanner.nextLine();

        if (userService.loginUser(loginUsername, loginPassword)) {
            System.out.println("\nLogin successful!");
            System.out.println("Welcome to the Online Sports Equipment Rental Management System.");
            System.out.println("\nAvailable Sports Equipment:");
            System.out.println("1. Football");
            System.out.println("2. Cricket Bat");
            System.out.println("3. Badminton Racket");
            System.out.println("4. Basketball");
            System.out.println("5. Tennis Racket");
        } else {
            System.out.println("Invalid username or password. Login failed.");
        }

        scanner.close();
    }
}
 