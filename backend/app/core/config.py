from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Andamios Invein ERP"
    environment: str = "development"
    api_v1_prefix: str = "/api/v1"
    postgres_db: str = "andamios_invein"
    postgres_user: str = "andamios"
    postgres_password: str = "andamios"
    postgres_server: str = "db"
    postgres_port: int = 5432
    database_url: str | None = None
    backend_cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    jwt_secret_key: str = "andamios-invein-dev-secret-key-2026-secure"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def sqlalchemy_database_uri(self) -> str:
        if self.database_url:
            return self.database_url

        return (
            "sqlite:///./andamios_invein.db"
            if self.environment == "development"
            else (
                f"postgresql+psycopg://{self.postgres_user}:{self.postgres_password}"
                f"@{self.postgres_server}:{self.postgres_port}/{self.postgres_db}"
            )
        )


settings = Settings()