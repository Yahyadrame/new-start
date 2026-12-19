-- AlterTable
ALTER TABLE "User" ADD COLUMN     "restDays" TEXT[] DEFAULT ARRAY[]::TEXT[];
