package com.kalyan.RemoteWorkTracker.Util;

import com.mashape.unirest.http.HttpResponse;
import com.mashape.unirest.http.JsonNode;
import com.mashape.unirest.http.Unirest;
import com.mashape.unirest.http.exceptions.UnirestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Value("${mailersend.api.key}")
    private String apiKey;

    @Value("${mailersend.from.email}")
    private String fromEmail;

    @Value("${mailersend.from.name}")
    private String fromName;

    public void sendMail(String to, String subject, String body) {
        try {
            // Construct JSON payload manually to avoid extra dependencies if standard
            // org.json isn't directly available,
            // but Unirest usually handles JSON. Let's use string formatting for simplicity
            // and safety or basic JSON object if available.
            // valid json structure for mailersend:
            // {
            // "from": { "email": "...", "name": "..." },
            // "to": [ { "email": "..." } ],
            // "subject": "...",
            // "text": "..."
            // }

            // Using strict JSON construction to avoid escaping issues would be better, but
            // assuming Unirest's JsonNode is available:
            // We'll use a simple string construction for now, escaping quotes in
            // body/subject if needed,
            // but for OTP it's usually safe. Ideally we should use a JSON library.
            // Since Unirest is used, org.json.JSONObject should be on classpath.

            org.json.JSONObject from = new org.json.JSONObject();
            from.put("email", fromEmail);
            from.put("name", fromName);

            org.json.JSONArray toList = new org.json.JSONArray();
            org.json.JSONObject toObj = new org.json.JSONObject();
            toObj.put("email", to);
            toList.put(toObj);

            org.json.JSONObject payload = new org.json.JSONObject();
            payload.put("from", from);
            payload.put("to", toList);
            payload.put("subject", subject);
            payload.put("text", body);

            HttpResponse<JsonNode> request = Unirest.post("https://api.mailersend.com/v1/email")
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .body(payload)
                    .asJson();

            System.out.println("Email sent status: " + request.getStatus());
            System.out.println("Response body: " + request.getBody());

            if (request.getStatus() < 200 || request.getStatus() >= 300) {
                System.out.println("Failed to send email. Details: " + request.getBody());
            }

        } catch (UnirestException e) {
            System.out.println("Error in sending mail: " + e.getMessage());
            e.printStackTrace();
        } catch (Exception e) { // Catch JSON exceptions etc
            System.out.println("Error building email payload: " + e.getMessage());
            e.printStackTrace();
        }
    }

    public void sendOtpEmail(String to, String otpCode) {
        String subject = "TrackBuddy - Your OTP for Account Registration";
        String body = String.format(
                "Hello,\n\n" +
                        "Thank you for registering with TrackBuddy!\n\n" +
                        "Your One-Time Password (OTP) for account verification is: %s\n\n" +
                        "This OTP is valid for 10 minutes.\n\n" +
                        "If you did not request this OTP, please ignore this email.\n\n" +
                        "Best regards,\n" +
                        "TrackBuddy Team",
                otpCode);
        sendMail(to, subject, body);
    }
}
