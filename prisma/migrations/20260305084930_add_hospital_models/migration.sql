-- CreateTable
CREATE TABLE "hms_hospital_info" (
    "id" SERIAL NOT NULL,
    "firm_name" VARCHAR(200),
    "address1" VARCHAR(200),
    "synced_at" TEXT,

    CONSTRAINT "hms_hospital_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hms_doctors" (
    "code" VARCHAR(10) NOT NULL,
    "name" VARCHAR(100),
    "rate" DOUBLE PRECISION,
    "department" VARCHAR(10),
    "avg_con_time" INTEGER,
    "qualification" VARCHAR(100),
    "synced_at" TEXT,

    CONSTRAINT "hms_doctors_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "hms_doctorstiming" (
    "slno" SERIAL NOT NULL,
    "code" VARCHAR(10),
    "t1" DOUBLE PRECISION,
    "t2" DOUBLE PRECISION,
    "synced_at" TEXT,

    CONSTRAINT "hms_doctorstiming_pkey" PRIMARY KEY ("slno")
);

-- CreateTable
CREATE TABLE "hms_department" (
    "code" VARCHAR(10) NOT NULL,
    "name" VARCHAR(200),
    "synced_at" TEXT,

    CONSTRAINT "hms_department_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "admins" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "doctor_users" (
    "id" SERIAL NOT NULL,
    "doctor_code" VARCHAR(10) NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "email" TEXT NOT NULL,
    "phone" VARCHAR(15),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "doctor_code" VARCHAR(10) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "booking_date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_users_doctor_code_key" ON "doctor_users"("doctor_code");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_users_email_key" ON "doctor_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- AddForeignKey
ALTER TABLE "hms_doctorstiming" ADD CONSTRAINT "hms_doctorstiming_code_fkey" FOREIGN KEY ("code") REFERENCES "hms_doctors"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_doctor_code_fkey" FOREIGN KEY ("doctor_code") REFERENCES "hms_doctors"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
