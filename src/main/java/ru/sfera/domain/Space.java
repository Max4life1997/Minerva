package ru.sfera.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity @Table(name="spaces")
public class Space {
  @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
  @Column(name="space_key", nullable=false, unique=true, length=80) public String key;
  @Column(nullable=false) public String name;
  @Column(nullable=false) public String description="";
  @Column(nullable=false,columnDefinition="boolean default false") public boolean archived=false;
  @Column(nullable=false) public Instant createdAt=Instant.now();
  protected Space() {}
  public Space(String key, String name, String description) { this.key=key; this.name=name; this.description=description; }
  public Long getId() { return id; }
}
