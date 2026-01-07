@echo off
echo Setting up Wine Product Expiration Tracking...
echo.

echo Step 1: Running Django migration...
cd /d "c:\Users\abaka\OneDrive\Desktop\React\backend2"
python manage.py makemigrations inventory
python manage.py migrate

echo.
echo Step 2: Adding test wine products with expiration dates...
python add_expiring_wine_test_data.py

echo.
echo Setup complete! 
echo - Wine products now have expiration tracking
echo - Test data has been added with various expiration dates
echo - Go to Inventory Dashboard and click "AI Analysis" to see expiration alerts
echo.
pause