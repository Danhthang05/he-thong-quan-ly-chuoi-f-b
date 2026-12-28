package com.fnb.pos.payment.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Service
public class VietQrService {

    private final String bankBin;
    private final String bankName;
    private final String accountNo;
    private final String accountName;
    private final String template;

    public VietQrService(
            @Value("${app.vietqr.bank-bin:970422}") String bankBin,
            @Value("${app.vietqr.bank-name:MBBank}") String bankName,
            @Value("${app.vietqr.account-no:0123456789}") String accountNo,
            @Value("${app.vietqr.account-name:KAFEFLOW FNB CHAIN}") String accountName,
            @Value("${app.vietqr.template:compact2}") String template
    ) {
        this.bankBin = bankBin;
        this.bankName = bankName;
        this.accountNo = accountNo;
        this.accountName = accountName;
        this.template = template;
    }

    public String buildQrImageUrl(long amount, String paymentReference) {
        String encodedInfo = URLEncoder.encode(paymentReference, StandardCharsets.UTF_8);
        String encodedName = URLEncoder.encode(accountName, StandardCharsets.UTF_8);
        return String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%d&addInfo=%s&accountName=%s",
                bankBin, accountNo, template, amount, encodedInfo, encodedName
        );
    }

    public String getBankName() {
        return bankName;
    }

    public String getAccountNo() {
        return accountNo;
    }

    public String getAccountName() {
        return accountName;
    }
}
