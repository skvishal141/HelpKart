package com.campuskart.campuskart_backend.entity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;
@Entity
@Table(name="device_tokens",indexes={@Index(name="idx_device_tokens_email",columnList="user_email")})
public class DeviceToken{
  @Id
  @GeneratedValue(strategy=GenerationType.IDENTITY)
  private Long id;
  @Column(name="user_email",nullable=false,length=255)
  private String userEmail;
  @Column(name="token",nullable=false,unique=true,length=512)
  private String token;
  @Column(name="updated_at",nullable=false)
  private Instant updatedAt=Instant.now();
  public DeviceToken(){}
  public DeviceToken(String userEmail,String token){
    this.userEmail=userEmail;
    this.token=token;
    this.updatedAt=Instant.now();
  }
  public Long getId(){return id;}
  public String getUserEmail(){return userEmail;}
  public void setUserEmail(String userEmail){this.userEmail=userEmail;}
  public String getToken(){return token;}
  public void setToken(String token){this.token=token;}
  public Instant getUpdatedAt(){return updatedAt;}
  public void setUpdatedAt(Instant updatedAt){this.updatedAt=updatedAt;}
}
